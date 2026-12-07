({	
    addSuggestions:function (component, event, helper,searchInfo){
        console.log('*** in helper');
        //THIS IS TO SHOW SUGGESTION WHEN USER TYPE IN ADDRESS STREET FIELD
        //THIS CALLS API SUGGEST OF SMARTYSTREETS
        
        component.set('v.index',(event.target.id).replace('s',''));
        var index = component.get('v.index');
        console.log('INDEX'+index);
        var country= document.getElementById('country'+index).value;
        console.log('country helper'+country);
        
        if(country==undefined || country=='' ||
           (country!=undefined && (country.toLowerCase()=='usa') 
		   || country.toLowerCase().trim()=='united states'
           || country.toLowerCase().trim()=='united states of america'
           || country.toLowerCase().trim()=='us' )
        ){
            var addValue=event.target.value;   
            var param =addValue+';'+'US'; 
            console.log('***** param='+param); 
            console.log('****** '+addValue); 
            if(addValue!='' && addValue.length>3){ 
                console.log('*** call server');
               //GET THE SUGGESTIONS
                var action = component.get("c.getDropdownAddresses");
                action.setParams({
                    "Parameters": param
                });
                var opts = [];
                action.setCallback(this, function(response) {
                    if (response.getState() == "SUCCESS") {
                        console.log('******* THE API CALLED');
                        console.log(JSON.stringify(response.getReturnValue()));
                        var allValues = response.getReturnValue();
                        console.log('allValues '+allValues);
                        component.set('v.addresses',response.getReturnValue());
                        
                        //IF THERE ARE MORE THAN ONE ADDRESS THEN SHOW DROPDOWN
                        if (allValues != undefined && allValues.length>0){
                            console.log('allValues length '+allValues.length);
                            var dropdownDiv=document.getElementById('streetDropdown');
                            var streetDropdownPanel=document.getElementById('streetDropdownPanel');
                            if(index==0){
                                console.log('inside 0');
                                streetDropdownPanel.classList.remove("dropDownCss1");
                                streetDropdownPanel.classList.add("dropDownCss0");
                            }
                            if(index==1){
                                console.log('inside 1');
                                streetDropdownPanel.classList.remove("dropDownCss0");
                                streetDropdownPanel.classList.add("dropDownCss1");
                            }
                            dropdownDiv.classList.remove("achide");
                            dropdownDiv.classList.add("acshow");
                        } 
                        //HIDE THE DROPDOWN
                        else{
                            var dropdownDiv=document.getElementById('streetDropdown');
                            dropdownDiv.classList.remove("acshow");
                            dropdownDiv.classList.add("achide");
                        }   
                        searchInfo.timeId=undefined;
                        component.set("v.searchInfo",searchInfo);                 
                    }
                });
                $A.enqueueAction(action);
            }
            //IF STREET IS BLANK THEN RESET THE DROPDOWN 
            else{
                console.log('*** search key not full');
                //HIDE THE DROPDOWN VALUES
                var dropdownDiv=document.getElementById('streetDropdown');
                dropdownDiv.classList.remove("acshow");
                dropdownDiv.classList.add("achide");
                //CLEAR THE DROPDOWN VALUES
                var allValues=[];
                component.set('v.addresses',allValues); 
                searchInfo.timeId=undefined;
                component.set("v.searchInfo",searchInfo);
            }
        }        
    },

	getpostal : function(component, event, helper) {

		console.log('getpostal');

		var index = component.get("v.verifiedindex");

		var city = document.getElementById('city' + index).value;
		var state = document.getElementById('state' + index).value;
		var street = document.getElementById('s' + index).value;
		var country = document.getElementById('country' + index).value;
		var zip = document.getElementById('zip' + index).value;

		var street2 = '';
		var street2El = document.getElementById('s2' + index);

		if (street2El) {
			street2 = street2El.value;
		}

		var isVerificationNeeded =
			document.getElementById('need' + index).checked;

		component.set('v.showUseAsIs', true);

		// DO NOT VERIFY
		if (isVerificationNeeded) {

			helper.updateVerificationStatus(
				component,
				index,
				'Not Verified',
				'Verification was skipped by the user.',
				''
			);

			component.set('v.verifiedindex', parseInt(index, 10) + 1);

			$A.enqueueAction(component.get('c.reverify'));

			return;
		}

		var isblank =
			(city !== '' || state !== '' || street !== '')
			? 'false' : 'true';

		var el = document.getElementById('s' + index);
		var _y = 0;

		try {
			while (el && !isNaN(el.offsetLeft) && !isNaN(el.offsetTop)) {
				_y += el.offsetTop - el.scrollTop;
				el = el.offsetParent;
			}
		} catch(e) {}

		// ==========================================
		// GET CONFIGURATION FROM sObjaddresses
		// ==========================================

		var addresses = component.get('v.sObjaddresses');

		var autopopulateOff = false;
		var stopIfNotConfirmed = false;

		var currentAddress = null;
		console.log('$$addresses.lengthh ',addresses.length);
		if (addresses && addresses.length > 0) {

			for (var i = 0; i < addresses.length; i++) {

				var rows = addresses[i].oneRow;

				if (rows) {

					for (var j = 0; j < rows.length; j++) {

						if (String(rows[j].Index) === String(index)) {

							currentAddress = rows[j];

							autopopulateOff =
								currentAddress.AutopopulateCreationofBadAddressOff === true;

							stopIfNotConfirmed =
								currentAddress.StopIfNotConfirmed === true;

							break;
						}
					}
				}

				if (currentAddress) {
					break;
				}
			}
		}

		console.log('Current Address Configuration:', currentAddress);
		console.log('AutopopulateCreationofBadAddressOff:', autopopulateOff);
		console.log('StopIfNotConfirmed:', stopIfNotConfirmed);

		// ==========================================
		// CALL APEX
		// ==========================================

		var action = component.get("c.getTheAddress");

		action.setParams({
			street: street,
			street2: street2,
			city: city,
			state: state,
			country: country,
			zip: zip
		});

		action.setCallback(this, function(response) {

			console.log('Response State:', response.getState());

			if (response.getState() === "SUCCESS") {

				// Smarty returns a SINGLE OBJECT
				var result = response.getReturnValue();

				console.log('Smarty Complete Result:', result);

				var returnCode = '';
				var postalCode = '';
				var errorMessage = '';

				if (result && result.matchAddress) {

					returnCode = result.matchAddress.ReturnCode || '';
					postalCode = result.matchAddress.postalcode || '';
				}

				if (result && result.errorMessages &&
					result.errorMessages.length > 0) {

					errorMessage = result.errorMessages.join('; ');
				}

				// ==========================================
				// CHECK VERIFICATION RESULT
				// ==========================================

				var isConfirmed =
					returnCode.indexOf('Confirmed') === 0;

				var showUseAsIs = true;

				if (!isConfirmed &&
					(autopopulateOff || stopIfNotConfirmed)) {

					showUseAsIs = false;
				}

				// Store visibility for this address
				helper.updateAddressActionVisibility(
					component,
					index,
					showUseAsIs
				);

				console.log('Return Code:', returnCode);
				console.log('Show Use As Is:', showUseAsIs);

				// ==========================================
				// SUCCESSFUL VERIFICATION
				// ==========================================

				if (result && result.Success && isConfirmed) {

					if (postalCode !== '') {
						document.getElementById('zip' + index).value =
							postalCode;
					}

					helper.updateVerificationStatus(
						component,
						index,
						'Verified',
						returnCode,
						returnCode
					);

					component.set(
						'v.verifiedindex',
						parseInt(index, 10) + 1
					);

					component.set('v.showUseAsIs', true);

					document.getElementById('verifyagain').click();

					return;
				}

				// ==========================================
				// FAILURE - USE AS IT IS NOT ALLOWED
				// ==========================================

				if (!showUseAsIs) {

					helper.updateVerificationStatus(
						component,
						index,
						'Verification Failed',
						returnCode || errorMessage ||
						'Address verification failed.',
						returnCode
					);

					document.getElementById('ErrorboxMain').style.display = '';

					document.getElementById('Errorbox').style.paddingTop =
						(_y - 20) + 'px';

					if ((parseInt(index, 10) + 1) % 2 === 0) {

						document.getElementById('Errorbox').style.cssFloat = 'Right';
						document.getElementById('Errorbox').style.marginLeft = '0px';
						document.getElementById('Errorbox').style.marginRight = '33px';

					} else {

						document.getElementById('Errorbox').style.cssFloat = 'Left';
						document.getElementById('Errorbox').style.marginLeft = '33px';
						document.getElementById('Errorbox').style.marginRight = '0px';
					}

					document.getElementById('theMessage').innerHTML =
						street + ' ' + street2 + ' ' + city + ' ' + state;

					document.getElementById('ErrorboxHeader').innerHTML =
						'ADDRESS VERIFICATION FAILED';

					component.set('v.doingProcess', false);

					return;
				}

				// ==========================================
				// NORMAL FAILURE - BOTH BUTTONS
				// ==========================================

				helper.updateVerificationStatus(
					component,
					index,
					'Verification Failed',
					returnCode || errorMessage ||
					'Address verification failed.',
					returnCode
				);

				document.getElementById('ErrorboxMain').style.display = '';

				document.getElementById('Errorbox').style.paddingTop =
					(_y - 20) + 'px';

				if ((parseInt(index, 10) + 1) % 2 === 0) {

					document.getElementById('Errorbox').style.cssFloat = 'Right';
					document.getElementById('Errorbox').style.marginLeft = '0px';
					document.getElementById('Errorbox').style.marginRight = '33px';

				} else {

					document.getElementById('Errorbox').style.cssFloat = 'Left';
					document.getElementById('Errorbox').style.marginLeft = '33px';
					document.getElementById('Errorbox').style.marginRight = '0px';
				}

				document.getElementById('theMessage').innerHTML =
					street + ' ' + street2 + ' ' + city + ' ' + state;

				document.getElementById('ErrorboxHeader').innerHTML =
					isblank === 'false'
					? 'ADDRESS VERIFICATION FAILED'
					: 'YOU DID NOT ENTER ENOUGH INFORMATION';

				if (errorMessage) {
					console.log('Smarty error:', errorMessage);
				}

				component.set('v.doingProcess', false);

			} else {

				var errors = response.getError();
				var message = 'Unable to verify address.';

				if (errors && errors.length > 0 && errors[0].message) {
					message = errors[0].message;
				}

				helper.updateVerificationStatus(
					component,
					index,
					'Verification Failed',
					message,
					''
				);

				console.log(message);

				component.set('v.doingProcess', false);
			}
		});

		$A.enqueueAction(action);
	},

// UPDATE THE STATUS OF THE CORRESPONDING ADDRESS

updateVerificationStatus: function(
    component, index, status, message, returnCode
) {

    var addresses = component.get('v.sObjaddresses');

    for (var i = 0; i < addresses.length; i++) {

        var oneRow = addresses[i].oneRow;

        for (var j = 0; j < oneRow.length; j++) {

            var currentIndex = oneRow[j].Index;

            var streetEl = document.getElementById('s' + currentIndex);
            var street2El = document.getElementById('s2' + currentIndex);
            var cityEl = document.getElementById('city' + currentIndex);
            var stateEl = document.getElementById('state' + currentIndex);
            var zipEl = document.getElementById('zip' + currentIndex);
            var countryEl = document.getElementById('country' + currentIndex);
            var needEl = document.getElementById('need' + currentIndex);

            if (streetEl) {
                oneRow[j].streetvalue = streetEl.value;
            }

            if (street2El) {
                oneRow[j].street2value = street2El.value;
            }

            if (cityEl) {
                oneRow[j].cityvalue = cityEl.value;
            }

            if (stateEl) {
                oneRow[j].statevalue = stateEl.value;
            }

            if (zipEl) {
                oneRow[j].postalcodevalue = zipEl.value;
            }

            if (countryEl) {
                oneRow[j].countryvalue = countryEl.value;
            }

            if (needEl) {
                oneRow[j].IsSelectedToVerify = needEl.checked;
            }

            // UPDATE STATUS ONLY FOR THE CURRENT ADDRESS
            if (String(currentIndex) === String(index)) {

                oneRow[j].verificationStatus = status;
                oneRow[j].verificationMessage = message;
                oneRow[j].verificationReturnCode = returnCode;
            }
        }
    }

    // RERENDER WITH ALL CURRENT ADDRESS VALUES PRESERVED
    component.set('v.sObjaddresses', addresses);
},


getpostal : function(component, event, helper) {

    console.log('getpostal');

    var index = component.get("v.verifiedindex");

    var city = document.getElementById('city' + index).value;
    var state = document.getElementById('state' + index).value;
    var street = document.getElementById('s' + index).value;
    var country = document.getElementById('country' + index).value;
    var zip = document.getElementById('zip' + index).value;

    var street2 = '';
    var street2El = document.getElementById('s2' + index);

    if (street2El) {
        street2 = street2El.value;
    }

    var isVerificationNeeded =
        document.getElementById('need' + index).checked;

    component.set('v.showUseAsIs', true);

    // DO NOT VERIFY
    if (isVerificationNeeded) {

        helper.updateVerificationStatus(
            component,
            index,
            'Not Verified',
            'Verification was skipped by the user.',
            ''
        );

        component.set('v.verifiedindex', parseInt(index, 10) + 1);

        $A.enqueueAction(component.get('c.reverify'));

        return;
    }

    var isblank =
        (city !== '' || state !== '' || street !== '')
        ? 'false' : 'true';

    var el = document.getElementById('s' + index);
    var _y = 0;

    try {
        while (el && !isNaN(el.offsetLeft) && !isNaN(el.offsetTop)) {
            _y += el.offsetTop - el.scrollTop;
            el = el.offsetParent;
        }
    } catch(e) {}

    // ==========================================
    // GET CONFIGURATION FROM sObjaddresses
    // ==========================================

    var addresses = component.get('v.sObjaddresses');

    var autopopulateOff = false;
    var stopIfNotConfirmed = false;

    var currentAddress = null;
	console.log('$$addresses.length ',addresses.length);
    if (addresses && addresses.length > 0) {

        for (var i = 0; i < addresses.length; i++) {

            var rows = addresses[i].oneRow;

            if (rows) {

                for (var j = 0; j < rows.length; j++) {

                    if (String(rows[j].Index) === String(index)) {

                        currentAddress = rows[j];

                        autopopulateOff =
                            currentAddress.AutopopulateCreationofBadAddressOff === true;

                        stopIfNotConfirmed =
                            currentAddress.StopIfNotConfirmed === true;

                        break;
                    }
                }
            }

            if (currentAddress) {
                break;
            }
        }
    }

    console.log('Current Address Configuration:', currentAddress);
    console.log('AutopopulateCreationofBadAddressOff:', autopopulateOff);
    console.log('StopIfNotConfirmed:', stopIfNotConfirmed);

    // ==========================================
    // CALL APEX
    // ==========================================

    var action = component.get("c.getTheAddress");

    action.setParams({
        street: street,
        street2: street2,
        city: city,
        state: state,
        country: country,
        zip: zip
    });

    action.setCallback(this, function(response) {

        console.log('Response State:', response.getState());

        if (response.getState() === "SUCCESS") {

            // Smarty returns a SINGLE OBJECT
            var result = response.getReturnValue();

            console.log('Smarty Complete Result:', result);

            var returnCode = '';
            var postalCode = '';
            var errorMessage = '';

            if (result && result.matchAddress) {

                returnCode = result.matchAddress.ReturnCode || '';
                postalCode = result.matchAddress.postalcode || '';
            }

            if (result && result.errorMessages &&
                result.errorMessages.length > 0) {

                errorMessage = result.errorMessages.join('; ');
            }

            // ==========================================
            // CHECK VERIFICATION RESULT
            // ==========================================

            var isConfirmed =
                returnCode.indexOf('Confirmed') === 0;

            var showUseAsIs = true;

            if (!isConfirmed &&
                (autopopulateOff || stopIfNotConfirmed)) {

                showUseAsIs = false;
            }

            // Store visibility for this address
            helper.updateAddressActionVisibility(
                component,
                index,
                showUseAsIs
            );

            console.log('Return Code:', returnCode);
            console.log('Show Use As Is:', showUseAsIs);

            // ==========================================
            // SUCCESSFUL VERIFICATION
            // ==========================================

            if (result && result.Success && isConfirmed) {

                if (postalCode !== '') {
                    document.getElementById('zip' + index).value =
                        postalCode;
                }

                helper.updateVerificationStatus(
                    component,
                    index,
                    'Verified',
                    returnCode,
                    returnCode
                );

                component.set(
                    'v.verifiedindex',
                    parseInt(index, 10) + 1
                );

                component.set('v.showUseAsIs', true);

                document.getElementById('verifyagain').click();

                return;
            }

            // ==========================================
            // FAILURE - USE AS IT IS NOT ALLOWED
            // ==========================================

            if (!showUseAsIs) {

                helper.updateVerificationStatus(
                    component,
                    index,
                    'Verification Failed',
                    returnCode || errorMessage ||
                    'Address verification failed.',
                    returnCode
                );

                document.getElementById('ErrorboxMain').style.display = '';

                document.getElementById('Errorbox').style.paddingTop =
                    (_y - 20) + 'px';

                if ((parseInt(index, 10) + 1) % 2 === 0) {

                    document.getElementById('Errorbox').style.cssFloat = 'Right';
                    document.getElementById('Errorbox').style.marginLeft = '0px';
                    document.getElementById('Errorbox').style.marginRight = '33px';

                } else {

                    document.getElementById('Errorbox').style.cssFloat = 'Left';
                    document.getElementById('Errorbox').style.marginLeft = '33px';
                    document.getElementById('Errorbox').style.marginRight = '0px';
                }

                document.getElementById('theMessage').innerHTML =
                    street + ' ' + street2 + ' ' + city + ' ' + state;

                document.getElementById('ErrorboxHeader').innerHTML =
                    'ADDRESS VERIFICATION FAILED';

                component.set('v.doingProcess', false);

                return;
            }

            // ==========================================
            // NORMAL FAILURE - BOTH BUTTONS
            // ==========================================

            helper.updateVerificationStatus(
                component,
                index,
                'Verification Failed',
                returnCode || errorMessage ||
                'Address verification failed.',
                returnCode
            );

            document.getElementById('ErrorboxMain').style.display = '';

            document.getElementById('Errorbox').style.paddingTop =
                (_y - 20) + 'px';

            if ((parseInt(index, 10) + 1) % 2 === 0) {

                document.getElementById('Errorbox').style.cssFloat = 'Right';
                document.getElementById('Errorbox').style.marginLeft = '0px';
                document.getElementById('Errorbox').style.marginRight = '33px';

            } else {

                document.getElementById('Errorbox').style.cssFloat = 'Left';
                document.getElementById('Errorbox').style.marginLeft = '33px';
                document.getElementById('Errorbox').style.marginRight = '0px';
            }

            document.getElementById('theMessage').innerHTML =
                street + ' ' + street2 + ' ' + city + ' ' + state;

            document.getElementById('ErrorboxHeader').innerHTML =
                isblank === 'false'
                ? 'ADDRESS VERIFICATION FAILED'
                : 'YOU DID NOT ENTER ENOUGH INFORMATION';

            if (errorMessage) {
                console.log('Smarty error:', errorMessage);
            }

            component.set('v.doingProcess', false);

        } else {

            var errors = response.getError();
            var message = 'Unable to verify address.';

            if (errors && errors.length > 0 && errors[0].message) {
                message = errors[0].message;
            }

            helper.updateVerificationStatus(
                component,
                index,
                'Verification Failed',
                message,
                ''
            );

            console.log(message);

            component.set('v.doingProcess', false);
        }
    });

    $A.enqueueAction(action);
},


    saveAddressAfterSucess : function(component, event, helper) { 
       
        var addresses=component.get('v.sObjaddresses');
        for(var i=0;i<addresses.length;i++){           
            var oneRow=addresses[i].oneRow; 
            for(var j=0;j<oneRow.length;j++){
                var index=oneRow[j].Index;                
                addresses[i].oneRow[j].cityvalue=document.getElementById('city'+index).value;
                addresses[i].oneRow[j].statevalue=document.getElementById('state'+index).value;               
                addresses[i].oneRow[j].streetvalue=document.getElementById('s'+index).value;             
                addresses[i].oneRow[j].countryvalue=document.getElementById('country'+index).value;
                addresses[i].oneRow[j].postalcodevalue=document.getElementById('zip'+index).value;
                
                addresses[i].oneRow[j].IsSelectedToVerify=document.getElementById('need'+index).checked;
                
                //IF STREET 2 IS ENABLED
                if(addresses[i].oneRow[j].street2Enabled){
                    addresses[i].oneRow[j].street2value=document.getElementById('s2'+index).value;
                }
            }
        }       
        
        var theaddresses=JSON.stringify(addresses);
        console.log(theaddresses);
        component.set('v.AddressString',theaddresses);

        
        //VG-27/11/2025- Commenting the update address code to move this component before object creation.

        const idRegex = /^[a-zA-Z0-9]{15}$|^[a-zA-Z0-9]{18}$/;
        
        component.set('v.readyToMove','true');
        component.set('v.doingProcess','false');
        
    },
    //HIDE THE SUGGESTIONS IF HOVER IS REMOVED 
    hideAutoSuggestion : function(component) {
        console.log('hideAutoSuggestion');
        var index = component.get('v.index');
        if(document.getElementById('s'+index)!=null){
            console.log('hover removed');
            var dropdownDiv=document.getElementById('streetDropdown');
            dropdownDiv.classList.remove("acshow");
            dropdownDiv.classList.add("achide");
        }
    },
    populateAddress : function(component) {
        
    },
    
updateAddressActionVisibility: function(component, index, showUseAsIs) {

    var addresses = component.get("v.sObjaddresses");

    if (!addresses || addresses.length === 0) {
        return;
    }

    var updated = false;

    addresses.forEach(function(firstRow) {

        if (firstRow.oneRow) {

            firstRow.oneRow.forEach(function(address) {

                if (String(address.Index) === String(index)) {

                    address.showUseAsIs = showUseAsIs;
                    updated = true;

                    console.log(
                        'Address Index:', address.Index,
                        'Show Use As Is:', address.showUseAsIs
                    );
                }
            });
        }
    });

    if (updated) {
        component.set("v.sObjaddresses", addresses);
    }

    // The popup is shared; this controls the currently active popup.
    component.set("v.showUseAsIs", showUseAsIs);
},

})
